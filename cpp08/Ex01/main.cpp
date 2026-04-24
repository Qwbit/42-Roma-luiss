#include "Bureaucrat.hpp"
#include "Form.hpp"
#include <iostream>
#include <string>

int main() {
    std::string bName, fName;
    int bGrade, fSignGrade, fExecGrade;
    
    std::cout << "=== CREAZIONE BUREAUCRAT ===" << std::endl;
    std::cout << "Nome: ";
    std::getline(std::cin, bName);
    std::cout << "Grado (1-150): ";
    std::cin >> bGrade;
    std::cin.ignore();

    try {
        Bureaucrat b(bName, bGrade);
        std::cout << "\nCreato: " << b << std::endl;

        std::cout << "\n=== CREAZIONE FORM ===" << std::endl;
        std::cout << "Nome modulo: ";
        std::getline(std::cin, fName);
        std::cout << "Grado per firmare: ";
        std::cin >> fSignGrade;
        std::cout << "Grado per eseguire: ";
        std::cin >> fExecGrade;
        std::cin.ignore();

        try {
            Form f(fName, fSignGrade, fExecGrade);
            std::cout << "\nCreato: " << f << std::endl;

            char choice;
            std::cout << "\nModificare il grado del burocrate? (s/n): ";
            std::cin >> choice;
            std::cin.ignore();
            
            if(choice == 's' || choice == 'S') {
                std::cout << "[I]ncremento o [D]ecremento? ";
                std::cin >> choice;
                std::cin.ignore();
                
                try {
                    if(choice == 'I' || choice == 'i') {
                        b.incrementGrade();
                        std::cout << "Nuovo grado: " << b.getGrade() << std::endl;
                    }
                    else if(choice == 'D' || choice == 'd') {
                        b.decrementGrade();
                        std::cout << "Nuovo grado: " << b.getGrade() << std::endl;
                    }
                } 
                catch(const std::exception& e) {
                    std::cout << "Errore modifica grado: " << e.what() << std::endl;
                }
            }

            std::cout << "\n=== TENTATIVO FIRMA ===" << std::endl;
            std::cout << "Stato pre-firma: " << f << std::endl;
            b.signForm(f);
            std::cout << "Stato post-firma: " << f << std::endl;

        } 
        catch(const std::exception& e) {
            std::cout << "Errore creazione form: " << e.what() << std::endl;
        }

    } 
    catch(const std::exception& e) {
        std::cout << "Errore creazione burocrate: " << e.what() << std::endl;
    }

    return 0;
}