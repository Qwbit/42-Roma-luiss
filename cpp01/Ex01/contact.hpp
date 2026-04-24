/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   contact.hpp                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: dbaldoni <dbaldoni@student.42.fr>          +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2024/06/26 15:18:32 by dbaldoni          #+#    #+#             */
/*   Updated: 2024/07/02 16:52:09 by dbaldoni         ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */


#ifndef CONTACT_HPP
# define CONTACT_HPP

# include <iostream>
# include <istream>


class Contact
{

public:
        void add_name(std::string c_name);
        void add_surname(std::string c_surname);
        void add_nickname(std::string c_nickname);
        void add_number(std::string c_number);
        void add_secret(std::string c_secret);

        std::string get(int id);

private:
    std::string name;
    std::string surname;
    std::string nickname;
    std::string number;
    std::string secret;

};


#endif