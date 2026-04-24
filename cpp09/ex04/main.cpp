/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.cpp                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@42student.roma.it>      #+#  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024-07-25 01:51:37 by dbaldoni          #+#    #+#             */
/*   Updated: 2024-07-25 01:51:37 by dbaldoni         ###   ########.it       */
/*                                                                            */
/* ************************************************************************** */

#include <iostream>
#include <fstream>
#include <string>

void replaceStringInFile(const std::string &filename, const std::string &s1, const std::string &s2) {
    std::ifstream infile(filename.c_str());
    if (!infile) {
        std::cerr << "Error: could not open file " << filename << std::endl;
        return;
    }

    std::string content;
    std::string line;
    while (std::getline(infile, line)) {
        content += line + '\n';
    }
    infile.close();

    std::string::size_type pos = 0;
    while ((pos = content.find(s1, pos)) != std::string::npos) {
        content.erase(pos, s1.length());
        content.insert(pos, s2);
        pos += s2.length();
    }

    std::ofstream outfile((filename + ".replace").c_str());
    if (!outfile) {
        std::cerr << "Error: could not create file " << filename << ".replace" << std::endl;
        return;
    }

    outfile << content;
    outfile.close();
}

int main(int argc, char *argv[]) {
    if (argc != 4) {
        std::cerr << "Usage: " << argv[0] << " <filename> <string1> <string2>" << std::endl;
        return 1;
    }

    std::string filename = argv[1];
    std::string s1 = argv[2];
    std::string s2 = argv[3];

    replaceStringInFile(filename, s1, s2);

    return 0;
}